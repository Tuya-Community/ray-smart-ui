import React, { useState } from 'react';
import { Tag } from '@ray-js/smart-ui';
import { DemoBlock, DemoRow } from '@/components';
import Strings from '../../i18n';

export default function Demo() {
  const [showPrimary, setShowPrimary] = useState(true);
  const [showSuccess, setShowSuccess] = useState(true);
  return (
    <>
      <DemoBlock title={Strings.getLang('basicUsage')} padding>
        <DemoRow align="baseline">
          <Tag className="demo-margin-right" type="primary">
            {Strings.getLang('label')}
          </Tag>
          <Tag className="demo-margin-right" type="success">
            {Strings.getLang('label')}
          </Tag>
          <Tag className="demo-margin-right" type="danger">
            {Strings.getLang('label')}
          </Tag>
          <Tag className="demo-margin-right" type="warning">
            {Strings.getLang('label')}
          </Tag>
        </DemoRow>
      </DemoBlock>

      <DemoBlock title={Strings.getLang('roundedCornerStyle')} padding>
        <DemoRow align="baseline">
          <Tag className="demo-margin-right" round type="primary">
            {Strings.getLang('label')}
          </Tag>
          <Tag className="demo-margin-right" round type="success">
            {Strings.getLang('label')}
          </Tag>
          <Tag className="demo-margin-right" round type="danger">
            {Strings.getLang('label')}
          </Tag>
          <Tag className="demo-margin-right" round type="warning">
            {Strings.getLang('label')}
          </Tag>
        </DemoRow>
      </DemoBlock>

      <DemoBlock title={Strings.getLang('markingStyle')} padding>
        <DemoRow align="baseline">
          <Tag className="demo-margin-right" mark type="primary">
            {Strings.getLang('label')}
          </Tag>
          <Tag className="demo-margin-right" mark type="success">
            {Strings.getLang('label')}
          </Tag>
          <Tag className="demo-margin-right" mark type="danger">
            {Strings.getLang('label')}
          </Tag>
          <Tag className="demo-margin-right" mark type="warning">
            {Strings.getLang('label')}
          </Tag>
        </DemoRow>
      </DemoBlock>

      <DemoBlock title={Strings.getLang('hollowStyle')} padding>
        <DemoRow align="baseline">
          <Tag className="demo-margin-right" plain type="primary">
            {Strings.getLang('label')}
          </Tag>
          <Tag className="demo-margin-right" plain type="success">
            {Strings.getLang('label')}
          </Tag>
          <Tag className="demo-margin-right" plain type="danger">
            {Strings.getLang('label')}
          </Tag>
          <Tag className="demo-margin-right" plain type="warning">
            {Strings.getLang('label')}
          </Tag>
        </DemoRow>
      </DemoBlock>

      <DemoBlock title={Strings.getLang('customColor')} padding>
        <DemoRow align="baseline">
          <Tag className="demo-margin-right" color="rgba(16, 208, 208, 1)">
            {Strings.getLang('label')}
          </Tag>
          <Tag
            className="demo-margin-right"
            color="rgba(16, 208, 208, 0.2)"
            textColor="rgba(16, 208, 208, 1)"
          >
            {Strings.getLang('label')}
          </Tag>
          <Tag className="demo-margin-right" color="rgba(16, 208, 208, 1)" plain>
            {Strings.getLang('label')}
          </Tag>
        </DemoRow>
      </DemoBlock>

      <DemoBlock title={Strings.getLang('labelSize')} padding>
        <DemoRow align="baseline">
          <Tag className="demo-margin-right" type="danger">
            {Strings.getLang('label')}
          </Tag>
          <Tag className="demo-margin-right" type="danger" size="medium">
            {Strings.getLang('label')}
          </Tag>
          <Tag className="demo-margin-right" type="danger" size="large">
            {Strings.getLang('label')}
          </Tag>
        </DemoRow>
      </DemoBlock>

      <DemoBlock title={Strings.getLang('closableTab')} padding>
        <DemoRow align="baseline">
          {showPrimary && (
            <Tag
              className="demo-margin-right"
              type="primary"
              size="medium"
              closeable
              id="primary"
              onClose={() => setShowPrimary(false)}
            >
              {Strings.getLang('label')}
            </Tag>
          )}
          {showSuccess && (
            <Tag
              className="demo-margin-right"
              type="success"
              size="medium"
              closeable
              id="success"
              onClose={() => setShowSuccess(false)}
            >
              {Strings.getLang('label')}
            </Tag>
          )}
        </DemoRow>
      </DemoBlock>
    </>
  );
}
